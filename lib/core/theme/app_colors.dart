import 'package:flutter/material.dart';

/// An immutable set of the 9 themed colours.
@immutable
class AppPalette {
  const AppPalette({
    required this.background,
    required this.surface,
    required this.ink,
    required this.muted,
    required this.faint,
    required this.accent,
    required this.accentSoft,
    required this.line,
    required this.lineStrong,
  });

  final Color background;
  final Color surface;
  final Color ink;
  final Color muted;
  final Color faint;
  final Color accent;
  final Color accentSoft;
  final Color line;
  final Color lineStrong;
}

/// Light (default): white does the work. Black is for words; red is kept for
/// the one thing to press and a few small marks.
const AppPalette kLightPalette = AppPalette(
  background: Color(0xFFFFFFFF),
  surface: Color(0xFFF4F4F6),
  ink: Color(0xFF141416),
  muted: Color(0xFF55565C),
  faint: Color(0xFF6E6F76),
  accent: Color(0xFFD9132B),
  accentSoft: Color(0xFFB30F22),
  line: Color(0x1A141416),
  lineStrong: Color(0x3D141416),
);

/// Dark: the same three colours, turned over.
const AppPalette kDarkPalette = AppPalette(
  background: Color(0xFF141416),
  surface: Color(0xFF1F1F22),
  ink: Color(0xFFFFFFFF),
  muted: Color(0xFFB6B7BD),
  faint: Color(0xFF8E8F96),
  accent: Color(0xFFFF4A55),
  accentSoft: Color(0xFFFF7C84),
  line: Color(0x24FFFFFF),
  lineStrong: Color(0x4DFFFFFF),
);

/// Static mirror of the *current* palette, for non-widget code (CustomPainters,
/// text-style helpers). Swapped on theme toggle; painters repaint and pick it
/// up, and reactive widgets rebuild via [PaletteProvider] / [context.watchTheme].
class AppColors {
  AppColors._();

  static AppPalette current = kLightPalette;

  static Color get background => current.background;
  static Color get surface => current.surface;
  static Color get ink => current.ink;
  static Color get muted => current.muted;
  static Color get faint => current.faint;
  static Color get accent => current.accent;
  static Color get accentSoft => current.accentSoft;
  static Color get line => current.line;
  static Color get lineStrong => current.lineStrong;
}

/// Provides the current palette to the tree and exposes a [toggle]. Widgets
/// that call [context.watchTheme] (or [context.palette]) rebuild when it flips.
class PaletteProvider extends InheritedWidget {
  const PaletteProvider({
    super.key,
    required this.palette,
    required this.isDark,
    required this.toggle,
    required super.child,
  });

  final AppPalette palette;
  final bool isDark;
  final VoidCallback toggle;

  static PaletteProvider? maybeOf(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<PaletteProvider>();

  @override
  bool updateShouldNotify(PaletteProvider old) =>
      palette != old.palette || isDark != old.isDark;
}

extension PaletteContext on BuildContext {
  /// The live palette (also registers a rebuild dependency).
  AppPalette get palette =>
      PaletteProvider.maybeOf(this)?.palette ?? kLightPalette;

  /// Register a theme dependency without needing the palette value — call at
  /// the top of a build that reads colours via [AppColors].
  void watchTheme() => PaletteProvider.maybeOf(this);

  bool get isDarkTheme => PaletteProvider.maybeOf(this)?.isDark ?? false;

  VoidCallback? get toggleTheme => PaletteProvider.maybeOf(this)?.toggle;
}
