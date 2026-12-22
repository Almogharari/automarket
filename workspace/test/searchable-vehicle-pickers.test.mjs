import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

test('make, model and city fields use the searchable picker while retaining datalist sources', () => {
  assert.match(html, /attachVehiclePicker\(makeField,'vehicleMakeOptions'\)/);
  assert.match(html, /attachVehiclePicker\(modelField,'vehicleModelOptions'\)/);
  assert.match(html, /attachVehiclePicker\(listingFormElement\.elements\.namedItem\('city'\),'vehicleCityOptions'\)/);
  assert.match(html, /field\.removeAttribute\('list'\)/);
  assert.match(html, /field\.dataset\.searchablePicker='true'/);
});

test('picker supports filtering, keyboard navigation, selection and accessible expanded state', () => {
  const start = html.indexOf('function attachVehiclePicker(');
  const end = html.indexOf('attachVehiclePicker(makeField', start);
  assert.ok(start >= 0 && end > start);
  const source = html.slice(start, end);
  for (const fragment of [
    "value.toLocaleLowerCase('he-IL').includes(query)",
    "event.key==='ArrowDown'",
    "event.key==='ArrowUp'",
    "event.key==='Enter'",
    "event.key==='Escape'",
    "field.setAttribute('aria-expanded','true')",
    "toggle.setAttribute('aria-expanded','true')",
    "field.dispatchEvent(new Event('input',{bubbles:true}))",
  ]) assert.ok(source.includes(fragment), `missing picker behavior: ${fragment}`);
});

test('picker explicitly preserves custom values instead of forcing a listed option', () => {
  assert.match(html, /אפשר להמשיך עם הערך שהקלדת/);
  assert.match(html, /אין התאמות ברשימה/);
  assert.match(html, /maxlength="60"/);
  assert.match(html, /maxlength="80"/);
});

test('seller edit form uses the same searchable make, model and city pickers', () => {
  assert.match(html, /attachVehiclePicker\(editMake,'sellerEditMakeOptions'\)/);
  assert.match(html, /attachVehiclePicker\(editModel,'sellerEditModelOptions'\)/);
  assert.match(html, /attachVehiclePicker\(sellerEditForm\.elements\.namedItem\('city'\),'sellerEditCityOptions'\)/);
});

test('year inputs in new and edit listing forms use the current year plus one', () => {
  assert.match(html, /const latestAllowedYear = String\(new Date\(\)\.getFullYear\(\) \+ 1\)/);
  assert.match(html, /querySelectorAll\('input\[name="year"\]'\)/);
  assert.match(html, /input\.max = latestAllowedYear/);
});
