import 'package:flutter/material.dart';

import '../core/theme/app_colors.dart';
import '../core/theme/app_text_styles.dart';
import '../core/utils/responsive.dart';
import 'reveal.dart';

/// The name of a section, above its content.
class SectionHeader extends StatelessWidget {
  const SectionHeader(this.label, {super.key});

  final String label;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    return Reveal(
      offset: 16,
      child: Text(
        label,
        style: AppText.sans(
          size: Responsive.isMobile(context) ? 16 : 18,
          weight: FontWeight.w600,
          color: AppColors.muted,
        ),
      ),
    );
  }
}
