export const KAFKA_BROKER = process.env.KAFKA_BROKER ?? "localhost:9093";
export const KAFKA_CLIENT_ID = "nestKafka";
export const KAFKA_CONSUMER_GROUP = "nestKafka-consumer";

// KAFKA TOPICS
export const KAFKA_TOPICS = {
  // AUTH EVENTS
  USER_REGISTERED: "user.registered",
  USER_LOGIN: "user.login",
  PASSWORD_RESET_REQUESTED: "user.password-reset-requested",

  // EVENT EVENTS
  EVENT_CREATED: "event.created",
  EVENT_UPDATED: "event.updated",
  EVENT_CANCELLED: "event.cancelled",

  // TICKET EVENTS
  TICKET_PURCHASED: "ticket.purchased",
  TICKET_CANCELLED: "ticket.cancelled",
  TICKET_CHECKED_IN: "ticket.checked-in",

  // NOTIFICATION EVENTS
  SEND_EMAIL: "notification.send-email",
  SEND_PUSH: "notification.send-push",
} as const;

export type KafkaTopics = (typeof KAFKA_TOPICS)[keyof typeof KAFKA_TOPICS];
