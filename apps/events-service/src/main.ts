import { NestFactory } from "@nestjs/core";
import { EventsServiceModule } from "./events-service.module";
import { SERVICES_PORTS } from "@app/common";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

async function bootstrap() {
  const app = await NestFactory.create(EventsServiceModule);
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
  await app.listen(SERVICES_PORTS.EVENTS_SERVICE);
  console.log(
    `events service is running on port ${SERVICES_PORTS.EVENTS_SERVICE} 👺`,
  );
}
bootstrap();
