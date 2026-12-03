// Validate a postcard document. Zero dependencies: this mirrors schema/postcard-md.schema.json,
// and test/engine.test.mjs keeps the two in step.

import { THEME_IDS } from '../themes/index.mjs';
import { SIZE_IDS } from './papers.mjs';
import { charCount } from './text.mjs';
import { imageKind } from './image.mjs';

export const TOP_FIELDS = ['$schema', 'theme', 'size', 'lang', 'front', 'back'];
export const FRONT_FIELDS = ['headline', 'greeting', 'place', 'image', 'focus'];
export const BACK_FIELDS = ['message', 'address', 'stamp', 'caption'];
export const REQUIRED = ['front'];
export const FRONT_REQUIRED = ['headline'];
export const LIMITS = {
  front: { headline: 48, greeting: 40, place: 60, image: 20000000, focus: 9 },
  back: { message: 700, stamp: 30, caption: 90 },
  address: { lines: 6, line: 40 },
};
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const FOCUS = /^(\d{1,3})% (\d{1,3})%$/;
const LONG_MESSAGE = 480;

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Check a document. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!isObject(doc)) return { errors: ['the file must hold one JSON object'], warnings };

  for (const key of Object.keys(doc)) {
    if (!TOP_FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${TOP_FIELDS.slice(1).join(', ')})`);
  }
  for (const key of ['$schema', 'theme', 'size', 'lang']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  if (typeof doc.theme === 'string' && !THEME_IDS.includes(doc.theme)) errors.push(`"theme" is "${doc.theme}"; use one of: ${THEME_IDS.join(', ')}`);
  if (typeof doc.size === 'string' && !SIZE_IDS.includes(doc.size)) errors.push(`"size" is "${doc.size}"; use one of: ${SIZE_IDS.join(', ')}`);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);

  // front
  if (doc.front === undefined) errors.push('"front" is required: add an object with at least a "headline"');
  else if (!isObject(doc.front)) errors.push('"front" must be an object');
  else {
    const front = doc.front;
    for (const key of Object.keys(front)) {
      if (!FRONT_FIELDS.includes(key)) errors.push(`unknown field "front.${key}" (allowed: ${FRONT_FIELDS.join(', ')})`);
    }
    if (typeof front.headline !== 'string' || front.headline.trim() === '') errors.push('"front.headline" is required and must be non-empty text');
    for (const key of ['greeting', 'place', 'image', 'focus']) {
      if (front[key] !== undefined && typeof front[key] !== 'string') errors.push(`"front.${key}" must be text`);
    }
    for (const key of ['headline', 'greeting', 'place', 'image']) {
      if (typeof front[key] === 'string' && charCount(front[key]) > LIMITS.front[key]) {
        errors.push(`"front.${key}" has ${charCount(front[key])} characters; the limit is ${LIMITS.front[key]}`);
      }
    }
    if (typeof front.image === 'string' && front.image.trim() && !imageKind(front.image)) {
      errors.push('"front.image" must be a web address (https://...), a data:image URI, or a file path');
    }
    if (typeof front.focus === 'string') {
      const m = front.focus.match(FOCUS);
      if (!m || Number(m[1]) > 100 || Number(m[2]) > 100) errors.push(`"front.focus" is "${front.focus}"; use two percentages such as "50% 30%"`);
    }
    if (front.focus !== undefined && front.image === undefined) warnings.push('"front.focus" has no effect without "front.image"');
  }

  // back
  if (doc.back !== undefined) {
    if (!isObject(doc.back)) errors.push('"back" must be an object');
    else {
      const back = doc.back;
      for (const key of Object.keys(back)) {
        if (!BACK_FIELDS.includes(key)) errors.push(`unknown field "back.${key}" (allowed: ${BACK_FIELDS.join(', ')})`);
      }
      for (const key of ['message', 'stamp', 'caption']) {
        if (back[key] !== undefined && typeof back[key] !== 'string') errors.push(`"back.${key}" must be text`);
        else if (typeof back[key] === 'string' && charCount(back[key]) > LIMITS.back[key]) {
          errors.push(`"back.${key}" has ${charCount(back[key])} characters; the limit is ${LIMITS.back[key]}`);
        }
      }
      if (back.address !== undefined) {
        if (!Array.isArray(back.address) || back.address.some((l) => typeof l !== 'string')) {
          errors.push('"back.address" must be a list of text lines, such as ["Ada Wren", "14 Larkspur Lane"]');
        } else {
          if (back.address.length > LIMITS.address.lines) errors.push(`"back.address" has ${back.address.length} lines; the limit is ${LIMITS.address.lines}`);
          back.address.forEach((line, i) => {
            if (charCount(line) > LIMITS.address.line) errors.push(`"back.address[${i}]" has ${charCount(line)} characters; the limit is ${LIMITS.address.line}`);
          });
        }
      }
      if (typeof back.message === 'string' && charCount(back.message) > LONG_MESSAGE) {
        warnings.push(`the message has ${charCount(back.message)} characters; the text shrinks to fit. Consider a shorter message.`);
      }
    }
  }
  return { errors, warnings };
}
