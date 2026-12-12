cask "xiu" do
  version "0.4.0-alpha.25"
  sha256 "2e4f5a823bf9811b7ea8582462be2f94ca828e5c165f9b806b4f9d1572cf1ee8"

  url "https://cli.xiu.ai/desktop/alpha/v#{version}/XIU_#{version}_aarch64.dmg"
  name "XIU"
  desc "Connect and manage your AI coding agent apps"
  homepage "https://xiu.ai/integrations"

  livecheck do
    url "https://cli.xiu.ai/desktop/alpha/latest.json"
    strategy :json do |json|
      json["version"]
    end
  end

  auto_updates true
  depends_on arch: :arm64
  depends_on macos: :monterey

  app "XIU.app"

  uninstall quit: "ai.xiu.desktop"

  zap trash: [
    "~/Library/Application Support/ai.xiu.desktop",
    "~/Library/Caches/ai.xiu.desktop",
    "~/Library/Preferences/ai.xiu.desktop.plist",
    "~/Library/Saved Application State/ai.xiu.desktop.savedState",
    "~/Library/WebKit/ai.xiu.desktop",
  ]

  caveats <<~EOS
    Before removing XIU permanently, run "Disconnect all and clean up" in
    Settings > Account so your agent configs are restored first.
    Local credentials, backups, and helper files in ~/.xiu are kept by default.
  EOS
end
