import 'package:flutter/material.dart';

import '../core/data/resume_data.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_text_styles.dart';

/// The hero phone's screen: a home screen holding the nine shipped apps, with
/// two resume figures as widgets. Draw it at [width] and scale it to fit.
class PhoneHome extends StatelessWidget {
  const PhoneHome({super.key});

  static const double width = 272;

  @override
  Widget build(BuildContext context) {
    // A phone's wallpaper does not change with the page theme.
    const p = kLightPalette;
    final apps = ResumeData.featuredWork;
    final reports = ResumeData.stats[2], live = ResumeData.stats[3];

    return DecoratedBox(
      decoration: const BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xFFF7F7F9), Color(0xFFE9EAEE), Color(0xFFD9DBE1)],
          stops: [0, 0.5, 1],
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(18, 10, 18, 14),
        child: Column(
          children: [
            Row(
              children: [
                Padding(
                  padding: const EdgeInsets.only(left: 8),
                  child: Text(
                    '9:41',
                    style: AppText.sans(
                      size: 12,
                      weight: FontWeight.w600,
                      color: p.ink,
                    ),
                  ),
                ),
                const Spacer(),
                for (final i in const [
                  Icons.signal_cellular_alt,
                  Icons.wifi,
                  Icons.battery_full,
                ])
                  Icon(i, size: 13, color: p.ink),
              ],
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: _Widget(
                    stat: reports,
                    fill: p.accent,
                    ink: p.background,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _Widget(stat: live, fill: p.ink, ink: p.background),
                ),
              ],
            ),
            const Spacer(),
            for (var r = 0; r < 3; r++)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    for (var c = 0; c < 3; c++) _AppIcon(apps[r * 3 + c]),
                  ],
                ),
              ),
            const Spacer(),
            Container(
              padding: const EdgeInsets.all(11),
              decoration: BoxDecoration(
                color: Colors.white.withValues(alpha: 0.6),
                borderRadius: BorderRadius.circular(26),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  for (final i in const [
                    Icons.phone,
                    Icons.mail,
                    Icons.description,
                    Icons.view_in_ar,
                  ])
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: p.ink,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(i, size: 23, color: p.background),
                    ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _Widget extends StatelessWidget {
  const _Widget({required this.stat, required this.fill, required this.ink});
  final Stat stat;
  final Color fill;
  final Color ink;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 100,
      padding: const EdgeInsets.all(13),
      decoration: BoxDecoration(
        color: fill,
        borderRadius: BorderRadius.circular(22),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          FittedBox(
            fit: BoxFit.scaleDown,
            child: Text(
              stat.value,
              maxLines: 1,
              style: AppText.display(size: 32, color: ink),
            ),
          ),
          Text(
            stat.label.split(' · ').first,
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: AppText.sans(
              size: 11.5,
              height: 1.2,
              weight: FontWeight.w600,
              color: ink,
            ),
          ),
        ],
      ),
    );
  }
}

class _AppIcon extends StatelessWidget {
  const _AppIcon(this.app);
  final WorkProject app;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 70,
      child: Column(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(14),
            child: Image.asset(
              app.icon,
              width: 58,
              height: 58,
              fit: BoxFit.cover,
              filterQuality: FilterQuality.medium,
              excludeFromSemantics: true,
              errorBuilder: (_, _, _) => const SizedBox(width: 58, height: 58),
            ),
          ),
          const SizedBox(height: 5),
          Text(
            app.name.split(' · ').first,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: AppText.sans(
              size: 10,
              height: 1.2,
              weight: FontWeight.w600,
              color: kLightPalette.ink,
            ),
          ),
        ],
      ),
    );
  }
}
