// Smoke tests for the portfolio shell, on a laptop and on phones.
//
// The app runs infinite animations, so these pump fixed frames rather than
// pumpAndSettle. Any layout overflow fails the test.

import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:neesarg_portfolio/main.dart';

void main() {
  // Real fonts: the test placeholder is far wider than real type.
  setUpAll(() async {
    Future<ByteData> read(String name) async => ByteData.sublistView(
      await File('assets/fonts/$name.ttf').readAsBytes(),
    );
    await (FontLoader(
      'BarlowCondensed',
    )..addFont(read('BarlowCondensed-ExtraBoldItalic'))).load();
    await (FontLoader('TitilliumWeb')
          ..addFont(read('TitilliumWeb-Regular'))
          ..addFont(read('TitilliumWeb-SemiBold')))
        .load();
  });

  Future<void> boot(WidgetTester tester, Size size) async {
    tester.view.physicalSize = size;
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(const PortfolioApp());
    await tester.pump(const Duration(milliseconds: 100));
    await tester.pump(const Duration(seconds: 2));
    await tester.pump(const Duration(milliseconds: 100));
  }

  // Unmount, then let the entrance animations' delay timers run out.
  Future<void> close(WidgetTester tester) async {
    await tester.pumpWidget(const SizedBox());
    await tester.pump(const Duration(seconds: 5));
  }

  for (final size in const [Size(1440, 900), Size(820, 1180)]) {
    testWidgets('lays out at ${size.width}x${size.height}', (tester) async {
      await boot(tester, size);
      expect(find.text('Neesarg Darji'), findsWidgets);
      expect(find.text('Walk through it in 3D'), findsOneWidget);
      await close(tester);
    });
  }

  for (final size in const [Size(320, 568), Size(375, 667), Size(430, 932)]) {
    testWidgets('lays out on a ${size.width}x${size.height} phone', (
      tester,
    ) async {
      await boot(tester, size);
      expect(find.text('Explore in 3D'), findsOneWidget);

      await tester.tap(find.byTooltip('Menu'));
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 400));
      expect(find.text('Resume (PDF)'), findsOneWidget);
      await close(tester);
    });
  }
}
