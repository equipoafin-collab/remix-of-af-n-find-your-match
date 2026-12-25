import { describe, expect, it } from "vitest";
import { coincide } from "../texto";

describe("coincide", () => {
  it("encuentra sin tildes, sin mayúsculas, a medias y en cualquier orden", () => {
    expect(coincide("María José Núñez", "nunez mar")).toBe(true);
    expect(coincide("María José Núñez", "  JOSE ")).toBe(true);
    expect(coincide("María José Núñez", "maría lópez")).toBe(false);
  });
  it("sin texto valen todos", () => expect(coincide("Laura", " ")).toBe(true));
});
