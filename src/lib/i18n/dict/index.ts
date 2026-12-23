import { common } from "./common";
import { shell } from "./shell";
import { study } from "./study";
import { review } from "./review";
import { practice } from "./practice";
import { english } from "./english";
import { content } from "./content";
import { question } from "./question";

/** Англо-русский словарь интерфейса: ключ — исходная русская строка. */
export const enDictionary: Record<string, string> = {
  ...common,
  ...shell,
  ...study,
  ...review,
  ...practice,
  ...english,
  ...content,
  ...question,
};
