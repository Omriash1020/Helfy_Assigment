# Helfy_Assigment

This project is a full-stack demo system that combines multiple components to demonstrate an end-to-end environment.
Backend: Node.js + Express (REST API with JWT authentication and log4js logging)  
Frontend: Static HTML served by Nginx  
Database: TiDB (PD/TiKV/TiDB cluster)  
Messaging: Apache Kafka  
CDC: TiCDC streaming DB changes into Kafka (canal-json format)  
Consumer: Node.js consumer with kafkajs and log4js  
Containerization: Docker & Docker Compose for orchestration  


## Quick Start
To launch the entire environment, run:
```bash
docker compose up -d --build
