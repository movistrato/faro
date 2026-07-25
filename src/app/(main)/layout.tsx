import { Sidebar } from "@/components/shared/sidebar";
import { MobileHeader } from "@/components/shared/mobile-header";
import { MobileNav } from "@/components/shared/mobile-nav";
import { StreakCheck } from "@/components/shared/streak-check";
import { AppWalkthrough } from "@/components/shared/app-walkthrough";
import {
  getUnreadMessageCount,
  getUnreadNotificationCount,
  getUserProgress,
} from "@/db/queries";
import { CommandMenu } from "@/components/shared/command-menu";
import { GlobalModals } from "@/components/modals/global-modals";
import { LeagueResultModal } from "@/components/modals/league-result-modal";
import { ErrorBoundary } from "@/components/shared/error-boundary";
import { PreferencesLoader } from "@/components/shared/preferences-loader";
import type { LeagueResult } from "@/types";

type Props = {
  children: React.ReactNode;
};

export const dynamic = "force-dynamic";

export default async function MainLayout({ children }: Props) {
  const unreadMessages = await getUnreadMessageCount();
  const unreadNotifications = await getUnreadNotificationCount();
  const userProgress = await getUserProgress();

  return (
    <div className="relative flex h-screen overflow-hidden bg-white dark:bg-slate-900">
      <MobileHeader />
      <PreferencesLoader
        serverPreferences={
          userProgress?.clientPreferences as Record<string, any>
        }
      />
      <AppWalkthrough />

      <Sidebar
        notificationCount={unreadNotifications}
        unreadMessageCount={unreadMessages}
      />

      <main className="relative flex-1 h-full overflow-y-auto overflow-x-hidden z-10">
        <div className="relative max-w-[1056px] mx-auto pt-6 px-6 pb-24 lg:pb-8 min-h-full">
          <ErrorBoundary>{children}</ErrorBoundary>
        </div>
      </main>

      <MobileNav
        notificationCount={unreadNotifications}
        unreadMessageCount={unreadMessages}
      />
      <StreakCheck />
      <CommandMenu />

      <GlobalModals />

      {!!userProgress?.lastWeekResult && (
        <LeagueResultModal
          result={userProgress.lastWeekResult as LeagueResult}
        />
      )}
    </div>
  );
}
