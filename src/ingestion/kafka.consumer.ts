import { Kafka, logLevel } from "kafkajs";
import { ClinicalEvent } from "@/types/clinical.types";

export type KafkaConsumerOptions = {
  clientId: string;
  brokers: string[];
  groupId: string;
  topics: string[];
};

export const startKafkaConsumer = async (
  options: KafkaConsumerOptions,
  onEvent: (e: ClinicalEvent) => Promise<void> | void
): Promise<() => Promise<void>> => {
  const kafka = new Kafka({
    clientId: options.clientId,
    brokers: options.brokers,
    logLevel: logLevel.ERROR,
  });
  const consumer = kafka.consumer({ groupId: options.groupId });
  await consumer.connect();
  for (const topic of options.topics) {
    await consumer.subscribe({ topic, fromBeginning: false });
  }
  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;
      try {
        const payload = JSON.parse(message.value.toString());
        await onEvent(payload as ClinicalEvent);
      } catch {
        // ignore malformed messages in this demo
      }
    },
  });
  return async () => {
    await consumer.disconnect();
  };
};
