import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import {
  createSourceFile,
  ScriptTarget,
  ScriptKind,
  isJsxSelfClosingElement,
  isJsxAttribute,
  isStringLiteral,
  isJsxExpression,
  isArrayLiteralExpression,
  isIdentifier,
  isVariableDeclaration,
  forEachChild,
  transpileModule,
  ModuleKind,
} from 'typescript';
import { Check, CheckCircle, Package } from '../src/components/ui/icons.ts';

const source = await readFile(
  new URL('../src/features/rentals/config/amenities.ts', import.meta.url),
  'utf8',
);
const compiled = transpileModule(source, {
  compilerOptions: { module: ModuleKind.ESNext },
}).outputText.replace(
  /from ['"]@\/components\/ui\/icons['"]/g,
  `from ${JSON.stringify(new URL('../src/components/ui/icons.ts', import.meta.url).href)}`,
);
const { getAmenity, hasAmenity } = await import(
  'data:text/javascript;base64,' + Buffer.from(compiled).toString('base64')
);

test('every amenity and equipment option offered by the listing wizard has a specific icon', async () => {
  const wizard = (
    await Promise.all(
      ['PropertySteps.tsx', 'PropertyStep.tsx', 'model.ts'].map((file) =>
        readFile(new URL(`../src/features/landlord/wizard/${file}`, import.meta.url), 'utf8'),
      ),
    )
  ).join('\n');
  const tree = createSourceFile(
    'PropertySteps.tsx',
    wizard,
    ScriptTarget.Latest,
    true,
    ScriptKind.TSX,
  );
  const arrays = new Map();
  function collectArrays(node) {
    if (
      isVariableDeclaration(node) &&
      isIdentifier(node.name) &&
      node.initializer &&
      isArrayLiteralExpression(node.initializer)
    )
      arrays.set(node.name.text, node.initializer);
    forEachChild(node, collectArrays);
  }
  collectArrays(tree);
  const options = [];
  function visit(node) {
    if (
      isJsxSelfClosingElement(node) &&
      ['Checks', 'Checklist'].includes(node.tagName.getText(tree))
    ) {
      const attributes = node.attributes.properties;
      const label = attributes.find((a) => isJsxAttribute(a) && a.name.getText(tree) === 'label');
      if (
        label?.initializer &&
        isStringLiteral(label.initializer) &&
        ['Trang thiết bị hiện có', 'Tiện ích tại khu nhà'].includes(label.initializer.text)
      ) {
        const values = attributes.find(
          (a) => isJsxAttribute(a) && a.name.getText(tree) === 'options',
        );
        assert.ok(values?.initializer && isJsxExpression(values.initializer));
        const expression = values.initializer.expression;
        const array =
          expression && isIdentifier(expression) ? arrays.get(expression.text) : expression;
        assert.ok(
          array && isArrayLiteralExpression(array),
          'wizard options resolve to a literal or shared array',
        );
        for (const element of array.elements) {
          assert.ok(isStringLiteral(element), 'each option has a concrete label');
          options.push(element.text);
        }
      }
    }
    forEachChild(node, visit);
  }
  visit(tree);
  assert.ok(options.length >= 22, 'both wizard option groups are covered');
  for (const name of options) {
    const amenity = getAmenity(name);
    assert.ok(amenity, `${name} is registered`);
    assert.ok(amenity.icon, `${name} has an icon`);
    assert.notEqual(amenity.icon, Check);
    assert.notEqual(amenity.icon, CheckCircle);
    assert.notEqual(amenity.icon, Package, `${name} must not use the generic fallback`);
    assert.equal(amenity.label, name, 'preserves the posted label');
  }
});
test('legacy amenity codes resolve to labels and inherited keys are never treated as icons', () => {
  assert.equal(getAmenity('kitchen').label, 'Bếp nấu ăn riêng');
  assert.equal(getAmenity('camera').label, 'Camera an ninh');
  assert.equal(getAmenity('__proto__'), undefined);
  assert.equal(getAmenity('constructor'), undefined);
});

test('saved cards recognize API labels and legacy amenity codes', () => {
  assert.equal(hasAmenity(['Wifi/Internet', 'Máy lạnh'], 'wifi'), true);
  assert.equal(hasAmenity(['Wifi/Internet', 'Máy lạnh'], 'air_conditioner'), true);
  assert.equal(hasAmenity(['washing_machine'], 'washing_machine'), true);
  assert.equal(hasAmenity(['Thang máy'], 'elevator'), true);
  assert.equal(hasAmenity(['Bảo vệ'], 'wifi'), false);
});
