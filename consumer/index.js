const { Kafka } = require("kafkajs");
const log4js = require("log4js");

log4js.configure({
  appenders: { out: { type: "stdout" } },
  categories: { default: { appenders: ["out"], level: "info" } },
});
const log = log4js.getLogger();

const BROKER = process.env.KAFKA_BROKER || "kafka:9092";
const TOPIC  = process.env.KAFKA_TOPIC  || "tidb-changes";
const GROUP  = process.env.GROUP_ID     || "tidb-consumer";

(async () => {
  const kafka = new Kafka({
    clientId: "kafkajs",
    brokers: [BROKER],
    connectionTimeout: 10000,
    requestTimeout: 30000,
  });

  const consumer = kafka.consumer({ groupId: GROUP });

  try {
    log.info(JSON.stringify({ timestamp: new Date().toISOString(), action: "consumer_started", broker: BROKER, topic: TOPIC, groupId: GROUP }));

    await consumer.connect();
    await consumer.subscribe({ topic: TOPIC, fromBeginning: false });

    await consumer.run({
      autoCommit: true,
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const raw = message.value?.toString() || "";
          if (!raw) return;

          // TiCDC -> Kafka (canal-json)
          const evt = JSON.parse(raw);

          // evt.type: INSERT / UPDATE / DELETE
          // evt.table: שם הטבלה
          // evt.data: מערך רשומות "חדשות"
          // evt.old:  מערך רשומות "ישנות" (לפני שינוי)  לעתים null
          const safeData = Array.isArray(evt.data) && evt.data.length ? evt.data[0] : null;
          const safeOld  = Array.isArray(evt.old)  && evt.old.length  ? evt.old[0]  : null;

          log.info(JSON.stringify({
            timestamp: new Date().toISOString(),
            action: "db_change",
            source: "ticdc",
            database: evt.database,
            table: evt.table,
            type: evt.type,        // INSERT / UPDATE / DELETE
            pkNames: evt.pkNames,
            data: safeData,        // ערכים אחרי השינוי
            old: safeOld,          // ערכים לפני השינוי (אם יש)
            kafka: { topic, partition, offset: message.offset }
          }));
        } catch (e) {
          log.error(JSON.stringify({
            timestamp: new Date().toISOString(),
            action: "message_parse_error",
            error: e.message
          }));
        }
      },
    });

    // graceful shutdown
    const shutdown = async (sig) => {
      log.info(JSON.stringify({ timestamp: new Date().toISOString(), action: "consumer_shutdown", signal: sig }));
      try { await consumer.disconnect(); } catch {}
      process.exit(0);
    };
    process.on("SIGINT",  () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (e) {
    log.error(JSON.stringify({ timestamp: new Date().toISOString(), action: "consumer_error", error: e.message }));
    process.exit(1);
  }
})();
