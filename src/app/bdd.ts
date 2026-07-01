import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { Todo } from './model/todo';

@Injectable({
    providedIn: 'root'
})
export class Bdd {
    private apiUrl = '/api/todos';
    constructor(private http: HttpClient) {}

    getTreeTodos(): Observable<Todo[]> {
        return this.http.get<Todo[]>(this.apiUrl).pipe(
        map(todos => {
            const mainTodos = todos.filter(t => !t.parent_id);
            mainTodos.forEach(main => {
            main.subTodos = todos.filter(sub => sub.parent_id === main.id);
            });
            
            return mainTodos;
        })
        );
    }

    addTodo(title: string, parentId: number | null = null): Observable<Todo> {
        return this.http.post<Todo>(this.apiUrl, { title, parent_id: parentId });
    }
  
    updateTodo(id: number, completed: boolean): Observable<any> {
        return this.http.put(`${this.apiUrl}/${id}`, { completed: completed ? 1 : 0 });
    }

    deleteTodo(id: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${id}`);
    }
}
