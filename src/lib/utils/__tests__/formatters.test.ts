/**
 * Tests for RNC and Cédula formatting utilities
 */

import { formatRNC, formatCedula } from "../formatters";

describe("formatRNC", () => {
  it("should format short RNC correctly", () => {
    expect(formatRNC("1319999933")).toBe("131-99999-3");
  });

  it("should format long RNC correctly", () => {
    expect(formatRNC("13199999933")).toBe("131-9999993-3");
  });

  it("should handle partial input", () => {
    expect(formatRNC("131")).toBe("131");
    expect(formatRNC("1319")).toBe("131-9");
    expect(formatRNC("131999")).toBe("131-999");
    expect(formatRNC("1319999")).toBe("131-9999");
    expect(formatRNC("131999993")).toBe("131-99999-3");
  });

  it("should remove non-digit characters", () => {
    expect(formatRNC("131-99999-3")).toBe("131-99999-3");
    expect(formatRNC("131abc99999def3")).toBe("131-99999-3");
    expect(formatRNC("1-3-1-9-9-9-9-9-3")).toBe("131-99999-3");
  });

  it("should limit to 11 digits maximum", () => {
    expect(formatRNC("131999999331234567")).toBe("131-9999993-3");
  });

  it("should handle empty input", () => {
    expect(formatRNC("")).toBe("");
  });
});

describe("formatCedula", () => {
  it("should format cédula correctly", () => {
    expect(formatCedula("00112345678")).toBe("001-1234567-8");
  });

  it("should handle partial input", () => {
    expect(formatCedula("001")).toBe("001");
    expect(formatCedula("0011")).toBe("001-1");
    expect(formatCedula("001123")).toBe("001-123");
    expect(formatCedula("0011234567")).toBe("001-1234567");
    expect(formatCedula("00112345678")).toBe("001-1234567-8");
  });

  it("should remove non-digit characters", () => {
    expect(formatCedula("001-1234567-8")).toBe("001-1234567-8");
    expect(formatCedula("001abc1234567def8")).toBe("001-1234567-8");
    expect(formatCedula("0-0-1-1-2-3-4-5-6-7-8")).toBe("001-1234567-8");
  });

  it("should limit to 11 digits maximum", () => {
    expect(formatCedula("001123456781234567")).toBe("001-1234567-8");
  });

  it("should handle empty input", () => {
    expect(formatCedula("")).toBe("");
  });
});

describe("Real-world scenarios", () => {
  it("should handle user typing RNC digit by digit", () => {
    const inputs = ["1", "13", "131", "1319", "13199", "131999", "1319999", "13199999", "131999993"];
    const expected = ["1", "13", "131", "131-9", "131-99", "131-999", "131-9999", "131-99999", "131-99999-3"];

    inputs.forEach((input, i) => {
      expect(formatRNC(input)).toBe(expected[i]);
    });
  });

  it("should handle user typing Cédula digit by digit", () => {
    const inputs = [
      "0",
      "00",
      "001",
      "0011",
      "00112",
      "001123",
      "0011234",
      "00112345",
      "001123456",
      "0011234567",
      "00112345678",
    ];
    const expected = [
      "0",
      "00",
      "001",
      "001-1",
      "001-12",
      "001-123",
      "001-1234",
      "001-12345",
      "001-123456",
      "001-1234567",
      "001-1234567-8",
    ];

    inputs.forEach((input, i) => {
      expect(formatCedula(input)).toBe(expected[i]);
    });
  });

  it("should handle pasting unformatted RNC", () => {
    expect(formatRNC("1319999933")).toBe("131-99999-3");
    expect(formatRNC("13199999933")).toBe("131-9999993-3");
  });

  it("should handle pasting unformatted Cédula", () => {
    expect(formatCedula("00112345678")).toBe("001-1234567-8");
  });

  it("should handle pasting already formatted values", () => {
    expect(formatRNC("131-99999-3")).toBe("131-99999-3");
    expect(formatCedula("001-1234567-8")).toBe("001-1234567-8");
  });
});
