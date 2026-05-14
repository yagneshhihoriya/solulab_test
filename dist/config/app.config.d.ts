export declare const appConfig: (() => {
    nodeEnv: string;
    port: number;
    apiPrefix: string;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    nodeEnv: string;
    port: number;
    apiPrefix: string;
}>;
export declare const databaseConfig: (() => {
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
}>;
export declare const jwtConfig: (() => {
    secret: string;
    expiration: string;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    secret: string;
    expiration: string;
}>;
export declare const encryptionConfig: (() => {
    cardEncryptionKey: string;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    cardEncryptionKey: string;
}>;
export declare const throttleConfig: (() => {
    ttl: number;
    limit: number;
}) & import("@nestjs/config").ConfigFactoryKeyHost<{
    ttl: number;
    limit: number;
}>;
