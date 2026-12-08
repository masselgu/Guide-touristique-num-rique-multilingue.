export type QuizAnswers = { budget: string; vibe: string; season: string; length: string; interests: string[] }
export function rankCities<T extends { id: string; name: string }>(cities: T[], answers: QuizAnswers): Array<{ city: T; score: number }>
export function classifyQuotedPrice(price: number, minimum: number, maximum: number): "fair" | "high" | "veryHigh"
