export type ApiResponse<T> = {
  data: T;
  message?: string;
};

export type User = {
  id: number;
  fullName: string;
  email: string;
};
