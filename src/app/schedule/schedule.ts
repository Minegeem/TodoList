import { Component, signal, OnInit, effect, computed } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface CalendarEvent {
  summary: string;
  start: Date;
  end: Date;
  location: string;
}

@Component({
  selector: 'app-schedule',
  standalone: true,
  imports: [
    MatFormFieldModule, MatInputModule, MatCardModule, MatIconModule, 
    MatButtonModule, MatButtonToggleModule, MatTabsModule, DatePipe, 
    FormsModule
  ],
  templateUrl: './schedule.html',
  styleUrl: './schedule.css'
})
export class ScheduleComponent implements OnInit {
  scheduleUrl = signal<string | null>(localStorage.getItem('user_schedule_url'));
  urlInputSignal = signal('');
  
  viewMode = signal<'day' | 'week'>('day'); 
  currentDate = signal<Date>(new Date());   
  allEvents = signal<CalendarEvent[]>([]);

  // 1. Filtrage Jour basé sur le timestamp à minuit pile
  dayEvents = computed(() => {
    const target = new Date(this.currentDate());
    target.setHours(0, 0, 0, 0);
    const targetTimestamp = target.getTime();
    
    return this.allEvents().filter(e => {
      const eventDate = new Date(e.start);
      eventDate.setHours(0, 0, 0, 0);
      return eventDate.getTime() === targetTimestamp;
    });
  });

  // 2. Filtrage Semaine basé sur les timestamps numériques stables
  weekDays = computed(() => {
    const pivot = this.currentDate();
    
    const startOfWeek = new Date(pivot);
    const day = startOfWeek.getDay();
    const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
    startOfWeek.setDate(diff);
    startOfWeek.setHours(0, 0, 0, 0);

    const daysArray = [];
    for (let i = 0; i < 5; i++) {
      const current = new Date(startOfWeek);
      current.setDate(startOfWeek.getDate() + i);
      current.setHours(0, 0, 0, 0);
      const currentTimestamp = current.getTime();
      
      const dayEvents = this.allEvents().filter(e => {
        const eventDate = new Date(e.start);
        eventDate.setHours(0, 0, 0, 0);
        return eventDate.getTime() === currentTimestamp;
      });

      daysArray.push({
        date: current,
        events: dayEvents,
        trackId: currentTimestamp // Utilisation du timestamp numérique pur comme identifiant unique
      });
    }
    return daysArray;
  });

  ngOnInit(): void {
    this.loadAndParseIcs();
  }

  constructor() {
    effect(() => {
      const url = this.scheduleUrl();
      if (url) {
        this.loadAndParseIcs();
      }
    });
  }

  async loadAndParseIcs() {
    const url = this.scheduleUrl();
    if (!url) return;
    try {
      let targetUrl = url;
      if (url.includes('edt-consult.univ-eiffel.fr')) {
        const baseUrl = window.location.origin; 
        targetUrl = url.replace('https://edt-consult.univ-eiffel.fr/jsp', `${baseUrl}/jsp`);
      } else if (url.startsWith('jsp/')) {
        targetUrl = `${window.location.origin}/${url}`;
      } else if (url.startsWith('/jsp/')) {
        targetUrl = `${window.location.origin}${url}`;
      }
      
      console.log("Appel EDT via le serveur unique sur :", targetUrl); 
      
      const response = await fetch(targetUrl);
      if (!response.ok) throw new Error("Impossible de charger l'EDT");
      const icsText = await response.text();
      this.parseIcs(icsText);
    } catch (error) {
      console.error("Erreur lors de la récupération de l'EDT :", error);
    }
  }

  private parseIcs(text: string) {
    const eventsList: CalendarEvent[] = [];
    const cleanText = text.replace(/\r/g, '').replace(/\n /g, '');
    const vEvents = cleanText.split('BEGIN:VEVENT');
    vEvents.shift(); 

    for (const vEvent of vEvents) {
      const summaryMatch  = vEvent.match(/SUMMARY(?:;[^:]*)?:(.*)/i);
      const dtStartMatch  = vEvent.match(/DTSTART(?:;[^:]*)?:(\d{8}T\d{6}Z?|\d{8})/i);
      const dtEndMatch    = vEvent.match(/DTEND(?:;[^:]*)?:(\d{8}T\d{6}Z?|\d{8})/i);
      const locationMatch = vEvent.match(/LOCATION(?:;[^:]*)?:(.*)/i);

      if (summaryMatch && dtStartMatch && dtEndMatch) {
        const summaryText  = summaryMatch[1].trim().replace(/\\,/g, ',').replace(/\\n/g, ' ');
        const locationText = locationMatch ? locationMatch[1].trim().replace(/\\,/g, ',').replace(/\\n/g, ' ') : 'Non spécifiée';

        eventsList.push({
          summary: summaryText,
          start: this.parseIcsDate(dtStartMatch[1]),
          end: this.parseIcsDate(dtEndMatch[1]),
          location: locationText
        });
      }
    }

    const sorted = eventsList.sort((a, b) => a.start.getTime() - b.start.getTime());
    
    // 1. On pousse d'abord les cours dans le signal
    this.allEvents.set(sorted);
    console.log(`${sorted.length} cours chargés avec succès depuis le fichier .ics.`);

    // 2. Uniquement ici, on gère la téléportation si nécessaire
    if (sorted.length > 0) {
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;

      const hasEventsToday = sorted.some(e => {
        const eventStr = `${e.start.getFullYear()}-${e.start.getMonth()}-${e.start.getDate()}`;
        return eventStr === todayStr;
      });

      if (!hasEventsToday) {
        const firstCourseDate = new Date(sorted[0].start);
        console.warn(`Aucun cours aujourd'hui. Téléportation au : ${firstCourseDate.toLocaleDateString()}`);
        this.currentDate.set(firstCourseDate);
      }
    }
  }

  private parseIcsDate(icsDate: string): Date {
    const year = parseInt(icsDate.substring(0, 4));
    const month = parseInt(icsDate.substring(4, 6)) - 1;
    const day = parseInt(icsDate.substring(6, 8));
    if (icsDate.includes('T')) {
      const hour = parseInt(icsDate.substring(9, 11));
      const min = parseInt(icsDate.substring(11, 13));
      const sec = parseInt(icsDate.substring(13, 15));
      if (icsDate.endsWith('Z')) return new Date(Date.UTC(year, month, day, hour, min, sec));
      return new Date(year, month, day, hour, min, sec);
    }
    return new Date(year, month, day);
  }

  navigate(direction: 'prev' | 'next'): void {
    const current = new Date(this.currentDate());
    const dayOfWeek = current.getDay();
    const isDayMode = this.viewMode() === 'day';
    let daysToMove = isDayMode ? 1 : 7;

    if (isDayMode) {
      if (direction === 'prev' && dayOfWeek === 1) daysToMove = 3; 
      if (direction === 'next' && dayOfWeek === 5) daysToMove = 3;
    }

    const modifier = direction === 'prev' ? -1 : 1;
    current.setDate(current.getDate() + (daysToMove * modifier));
    
    this.currentDate.set(current);
  }

  saveUrl(): void {
    const url = this.urlInputSignal().trim();
    if (url) {
      this.scheduleUrl.set(url);
      localStorage.setItem('user_schedule_url', url);
      this.urlInputSignal.set('');
    }
  }

  clearSchedule(): void {
    this.scheduleUrl.set(null);
    this.allEvents.set([]);
    localStorage.removeItem('user_schedule_url');
  }
}