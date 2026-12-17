export type User = {
    id: number;
    name: string;
    email: string;
    passwordHash: string;
    age: number | null;
    weight: number | null;
    height: number | null;
    avatarUrl: string | null;
    createdAt: string;
};