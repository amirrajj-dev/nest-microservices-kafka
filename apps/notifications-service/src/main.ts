import { NestFactory } from "@nestjs/core";
import { NotificationsServiceModule } from "./notifications-service.module";
import { MicroserviceOptions, Transport } from "@nestjs/microservices";
import { KAFKA_BROKER, KAFKA_CLIENT_ID } from "@app/kafka";
import { SERVICES_PORTS } from "@app/common";

async function bootstrap() {
  const app = await NestFactory.create(NotificationsServiceModule);
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.KAFKA,
    options: {
      client: {
        clientId: `${KAFKA_CLIENT_ID}-notifcations`,
        brokers: [KAFKA_BROKER],
      },
      consumer: {
        groupId: "notifications-consumer-group",
      },
    },
  });
  await app.startAllMicroservices();
  await app.listen(SERVICES_PORTS.NOTIFICATIONS_SERVICE);
  console.log(
    `notifications service is running on port ${SERVICES_PORTS.NOTIFICATIONS_SERVICE} 🐈‍⬛`,
  );
}
bootstrap();
