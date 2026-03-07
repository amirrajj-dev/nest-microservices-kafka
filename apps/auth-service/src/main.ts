import { NestFactory } from "@nestjs/core";
import { AuthServiceModule } from "./auth-service.module";
import { SERVICES_PORTS } from "@app/common";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

async function bootstrap() {
  const app = await NestFactory.create(AuthServiceModule);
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
  await app.listen(SERVICES_PORTS.AUTH_SERVICE);
  console.log(
    `auth service is running on port ${SERVICES_PORTS.AUTH_SERVICE} 🐍`,
  );
}
bootstrap();
