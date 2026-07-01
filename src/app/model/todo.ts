export interface Todo {
    id?: number,
    title: string;
    completed: number;
    parent_id?: number | null;
    subTodos?: Todo[];
    newSubTodoText?: string;
}