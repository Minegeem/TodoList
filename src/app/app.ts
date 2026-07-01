import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatSlideToggleModule,  } from '@angular/material/slide-toggle';
import {MatIconModule} from '@angular/material/icon';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, FormsModule, RouterLink, RouterLinkActive, MatSlideToggleModule, MatIconModule],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('todoListweb');
  isDarkMode = signal(false);
  private readonly THEME_KEY = 'user_theme_preference';

  ngOnInit(): void {
    this.initTheme();
  }

  initTheme(): void {
    const savedTheme = localStorage.getItem(this.THEME_KEY);
    if (savedTheme === 'dark') {
      this.isDarkMode.set(true);
      document.body.classList.add('dark-theme');
    } else {
      this.isDarkMode.set(false);
      document.body.classList.remove('dark-theme');
    }
  }

  toggleTheme(): void {
    this.isDarkMode.set(!this.isDarkMode());
    
    if (this.isDarkMode()) {
      document.body.classList.add('dark-theme');
      localStorage.setItem(this.THEME_KEY, 'dark'); 
    } else {
      document.body.classList.remove('dark-theme');
      localStorage.setItem(this.THEME_KEY, 'light'); 
    }
  }
}
