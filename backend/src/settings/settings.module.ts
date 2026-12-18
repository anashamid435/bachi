import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PlatformSettingsVersion } from './platform-settings-version.entity';
import { PlatformSettingsService } from './providers/platform-settings.service';

/** Versioned platform settings. Admin routes to read and save them come on Day 4. */
@Module({
  imports: [TypeOrmModule.forFeature([PlatformSettingsVersion])],
  providers: [PlatformSettingsService],
  exports: [PlatformSettingsService],
})
export class SettingsModule {}
