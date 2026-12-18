import 'package:flutter/material.dart';

import '../core/data/resume_data.dart';
import '../core/theme/app_colors.dart';
import '../core/theme/app_motion.dart';
import '../core/theme/app_text_styles.dart';
import '../core/utils/responsive.dart';
import 'hero_mobile.dart';

/// Work on a phone: one large screenshot at a time with the next app peeking
/// in. Swipe for another app, tap for another screen. It never moves by itself.
class WorkMobile extends StatefulWidget {
  const WorkMobile({super.key, required this.onOpen});

  final void Function(WorkProject project) onOpen;

  @override
  State<WorkMobile> createState() => _WorkMobileState();
}

class _WorkMobileState extends State<WorkMobile> {
  static const _gap = 14.0;
  static const _share = 0.6;
  final _pages = PageController(viewportFraction: _share);
  final Map<int, int> _shot = {};
  int _at = 0;

  List<WorkProject> get _apps => ResumeData.featuredWork;

  void _go(int i) => _pages.animateToPage(
    i.clamp(0, _apps.length - 1),
    duration: AppMotion.medium,
    curve: AppMotion.weighted,
  );

  void _tap(int i) {
    if (i != _at) return _go(i);
    setState(() => _shot[i] = ((_shot[i] ?? 0) + 1) % _apps[i].shots.length);
  }

  @override
  void dispose() {
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    context.watchTheme();
    final size = MediaQuery.sizeOf(context);
    final gutter = Responsive.gutter(context);
    // Narrow enough that a whole screenshot and its details fit on one screen.
    final cardW = (size.width - gutter) * _share - _gap;
    final cardH = (cardW * 1.78).clamp(280.0, 420.0);
    final app = _apps[_at];

    return Padding(
      padding: EdgeInsets.only(left: gutter),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            height: cardH,
            child: PageView.builder(
              controller: _pages,
              padEnds: false,
              clipBehavior: Clip.none,
              itemCount: _apps.length,
              onPageChanged: (i) => setState(() => _at = i),
              itemBuilder: (context, i) => Padding(
                padding: const EdgeInsets.only(right: _gap),
                child: _Shot(
                  app: _apps[i],
                  index: _shot[i] ?? 0,
                  width: cardW,
                  onTap: () => _tap(i),
                ),
              ),
            ),
          ),
          Padding(
            padding: EdgeInsets.only(right: gutter, top: 22),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Image.asset(
                        app.icon,
                        width: 48,
                        height: 48,
                        gaplessPlayback: true,
                        excludeFromSemantics: true,
                        filterQuality: FilterQuality.medium,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            app.name.toUpperCase(),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: AppText.display(size: 24, height: 1.15),
                          ),
                          Text(
                            app.tag.replaceAll(' · ', ', '),
                            style: AppText.label(size: 16),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 12),
                // Room for four lines, so nothing below jumps between apps.
                ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 94),
                  child: Text(
                    app.blurb,
                    style: AppText.sans(
                      size: 17,
                      height: 1.45,
                      color: AppColors.muted,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: OutlinePill(
                          label: 'App Store',
                          icon: Icons.arrow_outward,
                          onTap: () => widget.onOpen(app),
                        ),
                      ),
                    ),
                    Text(
                      '${_at + 1} of ${_apps.length}',
                      style: AppText.label(size: 15),
                    ),
                    const SizedBox(width: 6),
                    IconButton(
                      tooltip: 'Previous app',
                      onPressed: _at == 0 ? null : () => _go(_at - 1),
                      color: AppColors.ink,
                      disabledColor: AppColors.lineStrong,
                      icon: const Icon(Icons.arrow_back, size: 22),
                    ),
                    IconButton(
                      tooltip: 'Next app',
                      onPressed: _at == _apps.length - 1
                          ? null
                          : () => _go(_at + 1),
                      color: AppColors.ink,
                      disabledColor: AppColors.lineStrong,
                      icon: const Icon(Icons.arrow_forward, size: 22),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Shot extends StatelessWidget {
  const _Shot({
    required this.app,
    required this.index,
    required this.width,
    required this.onTap,
  });

  final WorkProject app;
  final int index;
  final double width;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final n = app.shots.length;
    return Semantics(
      button: true,
      label: '${app.name}, screen ${index + 1} of $n',
      onTap: onTap,
      excludeSemantics: true,
      child: GestureDetector(
        onTap: onTap,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: ColoredBox(
            color: AppColors.surface,
            child: Stack(
              fit: StackFit.expand,
              children: [
                AnimatedSwitcher(
                  duration: AppMotion.fast,
                  child: Image.asset(
                    app.shots[index],
                    key: ValueKey(index),
                    width: double.infinity,
                    height: double.infinity,
                    fit: BoxFit.cover,
                    alignment: Alignment.topCenter,
                    filterQuality: FilterQuality.medium,
                    cacheWidth: (width * MediaQuery.devicePixelRatioOf(context))
                        .round(),
                    errorBuilder: (_, _, _) => const SizedBox.expand(),
                  ),
                ),
                Align(
                  alignment: Alignment.bottomCenter,
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 12),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 10,
                      vertical: 7,
                    ),
                    decoration: BoxDecoration(
                      color: kDarkPalette.background.withValues(alpha: 0.78),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        for (var i = 0; i < n; i++)
                          AnimatedContainer(
                            duration: AppMotion.fast,
                            margin: const EdgeInsets.symmetric(horizontal: 2.5),
                            width: i == index ? 16 : 6,
                            height: 6,
                            decoration: BoxDecoration(
                              color: i == index
                                  ? kDarkPalette.accent
                                  : kDarkPalette.ink.withValues(alpha: 0.5),
                              borderRadius: BorderRadius.circular(3),
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
