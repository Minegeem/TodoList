import { Routes } from '@angular/router';
import { Todolist } from './todolist/todolist';
import { ScheduleComponent } from './schedule/schedule';

export const routes: Routes = [
  { path: '', redirectTo: 'todo', pathMatch: 'full' },
  { path: 'todo', component: Todolist },
  { path: 'schedule', component: ScheduleComponent },
  { path: '**', redirectTo: 'todo' }
];
