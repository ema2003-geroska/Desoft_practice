import { Component, HostListener } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  template: `<router-outlet></router-outlet>`
})
export class AppComponent {
  @HostListener('window:beforeunload', ['$event'])
  handleRefresh(event: BeforeUnloadEvent) {
    event.preventDefault();
    event.returnValue = '';
  }
}
