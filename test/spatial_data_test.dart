import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import '../tool/export_spatial_data.dart';

void main() {
  test('web/spatial/data.js matches resume_data.dart', () {
    expect(
      File(spatialDataPath).readAsStringSync(),
      buildSpatialData(),
      reason: 'Run: dart run tool/export_spatial_data.dart',
    );
  });

  test('every asset the 3D world loads exists', () {
    final paths = RegExp(
      r'assets/work/[\w.]+',
    ).allMatches(buildSpatialData()).map((m) => m[0]!);
    expect(paths, isNotEmpty);
    for (final p in paths) {
      expect(File(p).existsSync(), isTrue, reason: p);
    }
  });
}
