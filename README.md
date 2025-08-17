# Helfy Assignment

## Run
docker compose up -d

## Tests
1. curl http://localhost:3000/
2. Login API
3. docker compose logs -f consumer
4. docker run --rm --network helfy_assigment_default --entrypoint mysql mysql:8.0 -h tidb -P 4000 -uroot -e "USE appdb; INSERT INTO users (email,password) VALUES ('check@example.com','123');"
