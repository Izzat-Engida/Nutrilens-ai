import { minPortion, portionStep, toEditable, toPayloadItem, withQuantity } from '../portions';

const shiro = { food_name: 'Shiro wot', quantity: 150, unit: 'g', calories: 225, protein: 10.5, carbohydrates: 22.5, fat: 10.5 };

describe('portions', () => {
  it('steps grams by 25 and other units by halves', () => {
    expect(portionStep('g')).toBe(25);
    expect(portionStep('serving')).toBe(0.5);
    expect(minPortion('g')).toBe(10);
    expect(minPortion('cup')).toBe(0.5);
  });

  it('rescales nutrition from the per-unit values', () => {
    const item = withQuantity(toEditable(shiro, 'a'), 200);
    expect(item.quantity).toBe(200);
    expect(item.calories).toBe(300);
    expect(item.protein).toBe(14);
    expect(item.carbohydrates).toBe(30);
    expect(item.fat).toBe(14);
  });

  it('does not drift when stepping up and back down', () => {
    let item = toEditable(shiro, 'a');
    for (let i = 0; i < 8; i++) item = withQuantity(item, Number(item.quantity) + 25);
    for (let i = 0; i < 8; i++) item = withQuantity(item, Number(item.quantity) - 25);
    expect(item.calories).toBe(225);
    expect(item.protein).toBe(10.5);
  });

  it('never goes below the minimum portion', () => {
    expect(withQuantity(toEditable(shiro, 'a'), -50).quantity).toBe(10);
    expect(withQuantity(toEditable({ ...shiro, quantity: 1, unit: 'serving' }, 'b'), 0).quantity).toBe(0.5);
  });

  it('treats a saved zero quantity as one unit so it can still be scaled', () => {
    const item = toEditable({ ...shiro, quantity: 0, unit: 'serving', calories: 300 }, 'c');
    expect(withQuantity(item, 2).calories).toBe(600);
  });

  it('accepts string numbers from the API', () => {
    const item = toEditable({ ...shiro, quantity: '150', calories: '225' }, 'd');
    expect(withQuantity(item, 75).calories).toBe(113);
  });

  it('strips editing fields for the API', () => {
    const payload = toPayloadItem(toEditable(shiro, 'a'));
    expect(payload).toEqual(shiro);
    expect(payload).not.toHaveProperty('perUnit');
    expect(payload).not.toHaveProperty('key');
  });
});
