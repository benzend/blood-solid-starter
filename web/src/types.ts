// Written by the server from its Blood structs. To update: `make types`.

export type Todo = { id: number; title: string; done: boolean };
export type NewTodo = { title: string };
export type UpdateTodo = { done: boolean };
export type User = { id: number; email: string };
export type Credentials = { email: string; password: string };
export type ApiError = { message: string };
