{
  pkgs,
  lib,
  config,
  inputs,
  ...
}: {
  enterTest = ''
    echo "Running tests"
    git --version | grep --color=auto "${pkgs.git.version}"
  '';
}
