import 'package:flutter/material.dart';

import '../core/data/resume_data.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_text_styles.dart';
import '../core/utils/responsive.dart';
import '../widgets/reveal.dart';
import '../widgets/section_header.dart';
import '../widgets/section_shell.dart';

class AboutSection extends StatelessWidget {
  const AboutSection({super.key});

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final isMobile = Responsive.isMobile(context);
    final statementSize = Responsive.value(
      context,
      mobile: 22.0,
      tablet: 36.0,
      desktop: 44.0,
    );

    final statement = Reveal(
      child: _AccentedStatement(
        text: ResumeData.aboutExpanded,
        size: statementSize,
        highlights: const [
          'healthcare',
          'clean-architecture',
          'stable',
          'millions',
        ],
      ),
    );

    return SectionShell(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const SectionHeader('About'),
          SizedBox(height: isMobile ? 20 : 48),
          ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1040),
            child: statement,
          ),
          SizedBox(height: isMobile ? 40 : 110),
          const _StatsStrip(),
        ],
      ),
    );
  }
}

/// A paragraph in which the words that matter most are brighter.
class _AccentedStatement extends StatelessWidget {
  const _AccentedStatement({
    required this.text,
    required this.size,
    required this.highlights,
  });

  final String text;
  final double size;
  final List<String> highlights;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final base = AppText.sans(
      size: size,
      height: 1.45,
      weight: FontWeight.w600,
      letterSpacing: -0.3,
      color: AppColors.muted,
    );

    final words = text.split(' ');
    return RichText(
      text: TextSpan(
        style: base,
        children: [
          for (final w in words)
            TextSpan(
              text: '$w ',
              style:
                  highlights.any(
                    (h) => w.toLowerCase().contains(h.toLowerCase()),
                  )
                  ? base.copyWith(color: AppColors.ink)
                  : null,
            ),
        ],
      ),
    );
  }
}

class _StatsStrip extends StatelessWidget {
  const _StatsStrip();

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final isMobile = Responsive.isMobile(context);
    final stats = ResumeData.stats;

    final tiles = [
      for (var i = 0; i < stats.length; i++)
        Reveal(
          delay: Duration(milliseconds: 100 * i),
          child: _StatTile(stat: stats[i]),
        ),
    ];

    if (isMobile) {
      return Column(
        children: [
          for (var r = 0; r < tiles.length; r += 2)
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(child: tiles[r]),
                const SizedBox(width: 20),
                Expanded(child: tiles[r + 1]),
              ],
            ),
        ],
      );
    }

    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (var i = 0; i < tiles.length; i++) ...[
          Expanded(child: tiles[i]),
          if (i != tiles.length - 1) const SizedBox(width: 24),
        ],
      ],
    );
  }
}

/// One figure under a rule.
class _StatTile extends StatelessWidget {
  const _StatTile({required this.stat});
  final Stat stat;

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final isMobile = Responsive.isMobile(context);
    return Container(
      width: double.infinity,
      padding: EdgeInsets.only(top: 16, bottom: isMobile ? 26 : 20),
      decoration: BoxDecoration(
        border: Border(top: BorderSide(color: AppColors.lineStrong)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              stat.value,
              maxLines: 1,
              style: AppText.display(
                size: isMobile ? 46 : 64,
                height: 1.1,
                color: AppColors.ink,
              ),
            ),
          ),
          const SizedBox(height: 4),
          Text(
            stat.label.replaceAll(' · ', ', '),
            style: AppText.label(size: isMobile ? 15 : 16),
          ),
        ],
      ),
    );
  }
}
