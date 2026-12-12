export const btoa = (input: string): string => Buffer.from(String(input), 'utf8').toString('base64')
export const atob = (input: string): string => Buffer.from(String(input), 'base64').toString('utf8')
