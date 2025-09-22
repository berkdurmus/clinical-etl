import dotenv from "dotenv";

dotenv.config();

export type AppConfig = {
  port: number;
  mockMode: boolean;
  kafkaBrokers: string[];
  kafkaGroupId: string;
  sqlitePath: string;
};

export const config: AppConfig = {
  port: parseInt(process.env.PORT || "4000", 10),
  mockMode: (process.env.MOCK_MODE || "true").toLowerCase() === "true",
  kafkaBrokers: (process.env.KAFKA_BROKERS || "").split(",").filter(Boolean),
  kafkaGroupId: process.env.KAFKA_GROUP_ID || "clinical-etl-consumer",
  sqlitePath: process.env.SQLITE_PATH || "./data/metrics.sqlite",
};

export const isKafkaConfigured = (): boolean => config.kafkaBrokers.length > 0;
