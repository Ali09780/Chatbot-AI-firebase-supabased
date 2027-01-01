export class DatabaseError extends Error {
  readonly code: string | undefined;

  constructor(operation: string, message: string, code?: string) {
    super(`${operation}: ${message}`);
    this.name = "DatabaseError";
    this.code = code;
  }
}

export class ChatNotFoundError extends Error {
  constructor() {
    super("Chat not found.");
    this.name = "ChatNotFoundError";
  }
}
