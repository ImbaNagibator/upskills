import { common } from "./common";
import { shell } from "./shell";
import { study } from "./study";
import { practice } from "./practice";
import { english } from "./english";
import { content } from "./content";

/** Англо-русский словарь интерфейса: ключ — исходная русская строка. */
export const enDictionary: Record<string, string> = {
  ...common,
  ...shell,
  ...study,
  ...practice,
  ...english,
  ...content,
};
