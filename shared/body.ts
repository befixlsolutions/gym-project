import type { BodyAssessment, QuizAnswers } from "./types.js";

/** Adult BMI bands used by WHO for adults. Not a diagnosis. */
export function bmiBand(bmi: number, age: number): BodyAssessment["band"] {
  if (age < 18) return "youth";
  if (bmi < 18.5) return "underweight";
  if (bmi < 25) return "healthy";
  if (bmi < 30) return "overweight";
  return "obesity";
}

function bmrFor(weightKg: number, heightCm: number, age: number, sex: QuizAnswers["sex"]): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  if (sex === "male") return base + 5;
  if (sex === "female") return base - 161;
  return base + (5 - 161) / 2;
}

function activityFactor(days: QuizAnswers["daysPerWeek"]): number {
  if (days <= 2) return 1.375;
  if (days === 3) return 1.45;
  if (days === 4) return 1.55;
  if (days === 5) return 1.65;
  return 1.725;
}

/**
 * Screening numbers only.
 * BMI is weight ÷ height². It does not separate muscle from fat.
 * Calories use Mifflin–St Jeor BMR times a training-day factor.
 * Protein sits in the common 1.6–1.8 g/kg training range.
 */
export function assessBody(answers: Pick<QuizAnswers, "goal" | "daysPerWeek" | "sex" | "age" | "heightCm" | "weightKg">): BodyAssessment {
  const heightM = answers.heightCm / 100;
  const bmi = answers.weightKg / (heightM * heightM);
  const bmr = bmrFor(answers.weightKg, answers.heightCm, answers.age, answers.sex);
  const tdee = bmr * activityFactor(answers.daysPerWeek);

  let calories = tdee;
  if (answers.goal === "fat_loss") calories = tdee - 400;
  if (answers.goal === "muscle") calories = tdee + 250;
  if (answers.goal === "strength") calories = tdee + 200;

  const floor = answers.sex === "male" ? 1600 : answers.sex === "female" ? 1400 : 1500;
  calories = Math.max(floor, calories);

  const proteinPerKg = answers.goal === "fat_loss" || answers.goal === "muscle" ? 1.8 : 1.6;

  return {
    bmi: Math.round(bmi * 10) / 10,
    band: bmiBand(bmi, answers.age),
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    calories: Math.round(calories / 10) * 10,
    proteinG: Math.round((proteinPerKg * answers.weightKg) / 5) * 5,
    youthNote: answers.age < 18,
  };
}
