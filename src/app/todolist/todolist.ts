import { Component, ChangeDetectionStrategy, WritableSignal, signal, OnInit, inject } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { UpperCasePipe } from '@angular/common';
import { Todo } from '../model/todo';
import { FormsModule } from '@angular/forms';
import { NgClass } from '@angular/common';
import { Bdd } from '../bdd'; 

@Component({
  selector: 'app-todolist',
  standalone: true,
  imports: [UpperCasePipe, MatCheckboxModule, NgClass, MatInputModule, MatFormFieldModule, MatIconModule, FormsModule, MatCardModule],
  templateUrl: './todolist.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './todolist.css',
})
export class Todolist implements OnInit {
  private bddService = inject(Bdd);
  

  todoSignal = signal('');
  subTodoSignal = signal('');
  public todos: WritableSignal<Todo[]> = signal([]);
  

  ngOnInit(): void {
    this.loadTodos();
  }

  loadTodos(): void {
    this.bddService.getTreeTodos().subscribe((data) => {
      this.todos.set(data);
    });
  }

  addTodo(): void {
    const label = this.todoSignal().trim();
    if (!label) return;

    this.bddService.addTodo(label).subscribe(() => {
      this.todoSignal.set('');
      this.loadTodos(); 
    });
  }

  addSubTodo(parentTodo: Todo): void {
    const label = (parentTodo.newSubTodoText || '').trim();
    if (!label || !parentTodo.id) return;

    this.bddService.addTodo(label, parentTodo.id).subscribe(() => {
      parentTodo.newSubTodoText = '';
      this.loadTodos(); 
    });
  }

  clicked(todo: Todo): void {
    if (!todo.id) return;
    const nextStatus = !todo.completed; // Corrigé : .done au lieu de .completed
    
    this.bddService.updateTodo(todo.id, nextStatus).subscribe(() => {
      this.loadTodos();
    });
  }

  clickedSubTodo(parentTodo: Todo, subTodo: Todo): void {
    if (!subTodo.id || !parentTodo.id) return;
    const nextSubStatus = !subTodo.completed; // Corrigé : .done au lieu de .completed

    this.bddService.updateTodo(subTodo.id, nextSubStatus).subscribe(() => {
      if (parentTodo.subTodos) {
        const allDone = parentTodo.subTodos
          .map(s => s.id === subTodo.id ? { ...s, done: nextSubStatus } : s)
          .every(s => s.completed);

        this.bddService.updateTodo(parentTodo.id!, allDone).subscribe(() => {
          this.loadTodos();
        });
      } else {
        this.loadTodos();
      }
    });
  }

  deleteTodo(todo: Todo): void {
    if (!todo.id) return;
    this.bddService.deleteTodo(todo.id).subscribe(() => {
      this.loadTodos();
    });
  }

  deleteSubTodo(parentTodo: Todo, subTodo: Todo): void {
    if (!subTodo.id) return;
    this.bddService.deleteTodo(subTodo.id).subscribe(() => {
      this.loadTodos();
    });
  }


}