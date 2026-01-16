export class LocalStorageValidationError extends Error {
    constructor(
        readonly message: string,
    ) {
        super(message);
    }
}
