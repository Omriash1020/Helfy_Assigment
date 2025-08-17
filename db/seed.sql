USE appdb;

INSERT INTO users (email, password)
VALUES ('admin@example.com','Admin123!')
ON DUPLICATE KEY UPDATE email=email;
