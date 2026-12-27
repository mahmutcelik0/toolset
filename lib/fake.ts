// Test verisi üretimi. Uydurma kayıtlar; e-postalar ayrılmış example.* alanlarını kullanır.
import { pick, randomInt } from "./random.ts"

const FIRST = ["James", "Mary", "John", "Linda", "Robert", "Susan", "Michael", "Karen", "David", "Nancy", "Daniel", "Emma", "Lucas", "Olivia", "Noah", "Sophia", "Ethan", "Mia", "Liam", "Ava"]
const LAST = ["Smith", "Johnson", "Brown", "Taylor", "Anderson", "Thomas", "Jackson", "White", "Harris", "Martin", "Walker", "Hall", "Young", "King", "Wright", "Green", "Baker", "Adams", "Nelson", "Carter"]
const CITIES = ["Springfield", "Riverton", "Lakewood", "Fairview", "Greenville", "Oakdale", "Maplewood", "Brookfield", "Ashford", "Kingsport"]
const COUNTRIES = ["United States", "Canada", "United Kingdom", "Germany", "France", "Spain", "Italy", "Netherlands", "Japan", "Australia"]
const STREETS = ["Oak Street", "Maple Avenue", "Cedar Road", "Park Lane", "Main Street", "Hill Drive", "Lake View", "Sunset Boulevard"]
const COMPANIES = ["Acme Labs", "Globex", "Initech", "Umbrella Works", "Northwind", "Contoso", "Fabrikam", "Soylent Systems"]
const JOBS = ["Software Engineer", "Product Manager", "Designer", "Data Analyst", "Accountant", "Teacher", "Marketing Specialist", "Support Agent"]

export const FAKE_FIELDS = ["id", "firstName", "lastName", "email", "phone", "address", "city", "country", "company", "job", "birthDate"] as const
export type FakeField = (typeof FAKE_FIELDS)[number]
export type FakeRecord = Partial<Record<FakeField, string>>

const pad = (n: number, width = 2) => String(n).padStart(width, "0")

export function fakeRecords(count: number, fields: readonly FakeField[]): FakeRecord[] {
  return Array.from({ length: count }, (_, i) => {
    const firstName = pick(FIRST)
    const lastName = pick(LAST)
    const all: Record<FakeField, string> = {
      id: String(i + 1),
      firstName,
      lastName,
      email: `${firstName}.${lastName}${randomInt(100)}@example.${pick(["com", "org", "net"])}`.toLowerCase(),
      // 555-01xx kurgu için ayrılmış aralıktır
      phone: `+1-${200 + randomInt(700)}-555-01${pad(randomInt(100))}`,
      address: `${1 + randomInt(999)} ${pick(STREETS)}`,
      city: pick(CITIES),
      country: pick(COUNTRIES),
      company: pick(COMPANIES),
      job: pick(JOBS),
      birthDate: `${1950 + randomInt(56)}-${pad(1 + randomInt(12))}-${pad(1 + randomInt(28))}`,
    }
    return Object.fromEntries(fields.map((field) => [field, all[field]]))
  })
}

export function toCsv(records: FakeRecord[], fields: readonly FakeField[]): string {
  const cell = (value = "") => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)
  return [fields.join(","), ...records.map((record) => fields.map((field) => cell(record[field])).join(","))].join("\n")
}
