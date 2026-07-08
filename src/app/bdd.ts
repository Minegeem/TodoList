import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from, map } from 'rxjs';
import { Todo } from './model/todo';
import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, SQLiteDBConnection } from '@capacitor-community/sqlite';

@Injectable({ providedIn: 'root' })
export class Bdd {
    private apiUrl = '/api/todos';
    private sqlite = new SQLiteConnection(CapacitorSQLite);
    private db!: SQLiteDBConnection;
    private dbReady!: Promise<void>;
    private isNative = Capacitor.isNativePlatform();    

    constructor(private http: HttpClient) {
        if (this.isNative) {
            this.dbReady = this.initDb();
        } else {
            this.dbReady = Promise.resolve();
        }
    }

    async initDb() {
    try {
        const ret = await this.sqlite.checkConnectionsConsistency();
        const isConn = (await this.sqlite.isConnection('todos', false)).result;
        
        if (isConn) {
        this.db = await this.sqlite.retrieveConnection('todos', false);
        } else {
        this.db = await this.sqlite.createConnection('todos', false, 'no-encryption', 1, false);
        }
        
        await this.db.open();
        await this.db.execute(`
        CREATE TABLE IF NOT EXISTS todos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            completed INTEGER DEFAULT 0,
            parent_id INTEGER DEFAULT NULL
        )
        `);
        console.log('DB initialisée avec succès');
    } catch (e) {
        console.error('Erreur initDb:', e);
    }
    }

    getTreeTodos(): Observable<Todo[]> {
        if (this.isNative) {
        return from(this.dbReady.then(() => this.db.query('SELECT * FROM todos'))).pipe(
            map(res => {
            const todos: Todo[] = res.values || [];
            const mainTodos = todos.filter(t => !t.parent_id);
            mainTodos.forEach(main => {
                main.subTodos = todos.filter(sub => sub.parent_id === main.id);
            });
            return mainTodos;
            })
        );
        }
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
        if (this.isNative) {
        return from(
            this.db.run('INSERT INTO todos (title, parent_id) VALUES (?, ?)', [title, parentId])
            .then(res => ({ id: res.changes?.lastId, title, completed: 0, parent_id: parentId } as Todo))
        );
        }
        return this.http.post<Todo>(this.apiUrl, { title, parent_id: parentId });
    }

    updateTodo(id: number, completed: boolean): Observable<any> {
        if (this.isNative) {
        return from(this.db.run('UPDATE todos SET completed = ? WHERE id = ?', [completed ? 1 : 0, id]));
        }
        return this.http.put(`${this.apiUrl}/${id}`, { completed: completed ? 1 : 0 });
    }

    deleteTodo(id: number): Observable<any> {
        if (this.isNative) {
        return from(this.db.run('DELETE FROM todos WHERE id = ?', [id]));
        }
        return this.http.delete(`${this.apiUrl}/${id}`);
    }
}