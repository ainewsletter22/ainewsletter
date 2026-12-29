/**
 * Generates initials from a brand name by taking the first letter of each word.
 * Example: "Ingage IQ" -> "II", "My Brand" -> "MB"
 */
export function getBrandInitials(name: string): string {
  if (!name) return "";
  
  return name
    .split(/\s+/)
    .filter(word => word.length > 0)
    .map(word => word.charAt(0).toUpperCase())
    .slice(0, 2) // Limit to 2 initials max
    .join("");
}
