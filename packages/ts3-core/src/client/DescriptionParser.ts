export class DescriptionParser {
  static extractCharacterName(description?: string | null, customRegex?: string | null) {
    const raw = String(description ?? "")
      .replace(/\r/g, "\n")
      .trim();

    if (!raw) return null;

    // 1) Regex customizada do painel tem prioridade
    if (customRegex?.trim()) {
      try {
        const regex = new RegExp(customRegex, "i");
        const match = raw.match(regex);
        if (match?.[1]) {
          return this.cleanName(match[1]);
        }
      } catch {
        // ignora regex inválida
      }
    }

    // 2) Normaliza separadores comuns
    const normalized = raw
      .replace(/[|;]/g, "\n")
      .replace(/\t/g, "\n");

    const lines = normalized
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    // 3) Padrões explícitos mais comuns
    const explicitPatterns = [
      /^(?:char|character|main|nick|nome)\s*:\s*(.+)$/i,
      /^(?:char|character|main|nick|nome)\s*-\s*(.+)$/i,
      /^(?:char|character|main|nick|nome)\s*=\s*(.+)$/i,
      /^(?:char|character|main|nick|nome)\s+(.+)$/i,
    ];

    for (const line of lines) {
      for (const pattern of explicitPatterns) {
        const match = line.match(pattern);
        if (match?.[1]) {
          const cleaned = this.cleanName(match[1]);
          if (this.looksLikeCharacterName(cleaned)) {
            return cleaned;
          }
        }
      }
    }

    // 4) Busca "Char: Nome" em qualquer ponto do texto
    const inlinePatterns = [
      /(?:char|character|main|nick|nome)\s*:\s*([A-Za-zÀ-ÿ' -]{3,})/i,
      /(?:char|character|main|nick|nome)\s*-\s*([A-Za-zÀ-ÿ' -]{3,})/i,
      /(?:char|character|main|nick|nome)\s*=\s*([A-Za-zÀ-ÿ' -]{3,})/i,
    ];

    for (const pattern of inlinePatterns) {
      const match = raw.match(pattern);
      if (match?.[1]) {
        const cleaned = this.cleanName(match[1]);
        if (this.looksLikeCharacterName(cleaned)) {
          return cleaned;
        }
      }
    }

    // 5) Se houver uma linha "limpa", usa ela
    for (const line of lines) {
      const cleaned = this.cleanName(line);
      if (this.looksLikeCharacterName(cleaned)) {
        return cleaned;
      }
    }

    return null;
  }

  private static cleanName(value: string) {
    return String(value)
      .replace(/\[[^\]]*\]/g, " ")
      .replace(/\([^\)]*\)/g, " ")
      .replace(/\s{2,}/g, " ")
      .replace(/[|;]+$/g, "")
      .trim();
  }

  private static looksLikeCharacterName(value: string) {
    if (!value) return false;
    if (value.length < 3) return false;
    if (value.length > 40) return false;

    // evita pegar labels ou texto genérico
    const blocked = [
      "char",
      "character",
      "main",
      "nome",
      "nick",
      "discord",
      "instagram",
      "offline",
      "online",
      "sem desc",
      "sem descrição",
    ];

    const lower = value.toLowerCase();
    if (blocked.includes(lower)) return false;

    // aceita letras, espaços, apóstrofo e hífen
    return /^[A-Za-zÀ-ÿ' -]+$/.test(value);
  }
}