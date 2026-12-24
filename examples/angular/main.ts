import "@angular/compiler";
import { provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { CityFieldComponent } from "./city-field.component";

void bootstrapApplication(CityFieldComponent, { providers: [provideZonelessChangeDetection()] });
