import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTrips,parseMilesCell,mapImportCategory,normalizeImportDate} from '../src/importCsv.js';

test('parses Stride-style Distance with mi and Job Category',()=>{
  const rows=parseTrips(`Date,Distance,Job Category,Tax Deduction Value,Record Type,Notes
01/15/2026,12.3 mi,Delivery,$8.24,Automatic,Pharmacy run
01/16/2026,8.1 mi,Personal,$0.00,Manual,`);
  assert.equal(rows.length,2);
  assert.equal(rows[0].miles,12.3);
  assert.equal(rows[0].category,'Business');
  assert.equal(rows[0].date,'2026-01-15');
  assert.equal(rows[1].category,'Personal');
  assert.match(rows[0].from,/Delivery/);
});

test('parseMilesCell strips units and converts km',()=>{
  assert.equal(parseMilesCell('12.3 mi'),12.3);
  assert.equal(parseMilesCell('10'),10);
  assert.ok(Math.abs(parseMilesCell('1.609 km')-1)<0.01);
});

test('mapImportCategory covers Stride jobs',()=>{
  assert.equal(mapImportCategory('Delivery'),'Business');
  assert.equal(mapImportCategory('Rideshare'),'Business');
  assert.equal(mapImportCategory('Medical'),'Medical');
});

test('normalizeImportDate accepts US and ISO',()=>{
  assert.equal(normalizeImportDate('2026-03-10'),'2026-03-10');
  assert.equal(normalizeImportDate('3/10/2026'),'2026-03-10');
});

test('Claude markdown fence CSV still parses',()=>{
  const rows=parseTrips('```csv\nDate,Miles,Category,From,To,Purpose\n2026-03-01,8.4,Business,Home,UAB,Delivery\n```');
  assert.equal(rows[0].miles,8.4);
  assert.equal(rows[0].from,'Home');
});
