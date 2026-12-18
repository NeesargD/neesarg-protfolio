import 'package:flutter/material.dart';

import 'app_colors.dart';

/// Typographic system: two bundled families.
///  • [display]  — Barlow Condensed, extra bold italic: the racing voice.
///    Set it in capitals.
///  • [sans]     — Titillium Web, for body and UI.
///  • [label]    — Titillium Web, small, for captions and section names.
class AppText {
  AppText._();

  static TextStyle display({
    double size = 120,
    double height = 0.9,
    Color? color,
  }) => TextStyle(
    fontFamily: 'BarlowCondensed',
    fontSize: size,
    fontWeight: FontWeight.w800,
    fontStyle: FontStyle.italic,
    height: height,
    color: color ?? AppColors.ink,
  );

  static TextStyle sans({
    double size = 18,
    FontWeight weight = FontWeight.w400,
    double height = 1.5,
    double letterSpacing = 0,
    Color? color,
  }) => TextStyle(
    fontFamily: 'TitilliumWeb',
    fontSize: size,
    fontWeight: weight,
    height: height,
    letterSpacing: letterSpacing,
    color: color ?? AppColors.ink,
  );

  static TextStyle label({
    double size = 14,
    FontWeight weight = FontWeight.w600,
    Color? color,
  }) => sans(
    size: size,
    weight: weight,
    height: 1.4,
    color: color ?? AppColors.muted,
  );
}
