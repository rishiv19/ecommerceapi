export interface AuthUser {
  fullName?: string;
  email?: string;
  role: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest extends LoginRequest {
  fullName: string;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export interface RegistrationResponse {
  message?: string;
}
