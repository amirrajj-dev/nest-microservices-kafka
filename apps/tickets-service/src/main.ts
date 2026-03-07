import { NestFactory } from "@nestjs/core";
import { TicketsServiceModule } from "./tickets-service.module";
import { SERVICES_PORTS } from "@app/common";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

async function bootstrap() {
  const app = await NestFactory.create(TicketsServiceModule);
  const config = app.get(ConfigService);
  const NODE_ENV = config.get<string>("NODE_ENV");
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      enableDebugMessages: NODE_ENV === "development",
      whitelist: true,
      transformOptions: {
        enableImplicitConversion: true, // for using transform for dtos
      },
    }),
  );
  await app.listen(SERVICES_PORTS.TICKETS_SERVICE);
  console.log(
    `tickets service is running on port ${SERVICES_PORTS.TICKETS_SERVICE} 🐙`,
  );
}
bootstrap();
