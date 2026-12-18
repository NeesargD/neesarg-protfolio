import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core/theme/app_colors.dart';
import '../core/theme/app_motion.dart';
import '../core/theme/app_text_styles.dart';
import 'cursor/cursor_region.dart';
import 'magnetic.dart';

/// Opens the walk-in 3D world (web/spatial) in this tab. Names index.html
/// explicitly because `flutter run` does not serve directory indexes.
Future<void> openSpatialWorld() => launchUrl(
  Uri.base.resolve('spatial/index.html'),
  webOnlyWindowName: '_self',
);

/// The way into the 3D world: a solid accent pill.
class SpatialButton extends StatefulWidget {
  const SpatialButton({
    super.key,
    this.label = 'Walk through it in 3D',
    this.palette,
  });

  final String label;

  /// Overrides the page palette, for use on pictures that ignore the theme.
  final AppPalette? palette;

  @override
  State<SpatialButton> createState() => _SpatialButtonState();
}

class _SpatialButtonState extends State<SpatialButton> {
  bool _hover = false;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final p = widget.palette ?? context.palette;
    final onAccent = p.background;
    return Magnetic(
      child: Semantics(
        button: true,
        label: widget.label,
        excludeSemantics: true,
        onTap: openSpatialWorld,
        child: CursorRegion(
          label: 'enter',
          onTap: openSpatialWorld,
          child: MouseRegion(
            onEnter: (_) => setState(() => _hover = true),
            onExit: (_) => setState(() => _hover = false),
            child: AnimatedContainer(
              duration: AppMotion.fast,
              curve: AppMotion.soft,
              height: 52,
              padding: const EdgeInsets.symmetric(horizontal: 22),
              decoration: BoxDecoration(
                color: _hover ? p.accentSoft : p.accent,
                borderRadius: BorderRadius.circular(6),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.view_in_ar, size: 19, color: onAccent),
                  const SizedBox(width: 11),
                  Text(
                    widget.label,
                    style: AppText.sans(
                      size: 16,
                      height: 1,
                      weight: FontWeight.w600,
                      color: onAccent,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
