{
  pkgs,
  lib,
  config,
  inputs,
  ...
}: {
  env = {
    name = "ollama";
    DEVENV_HOME = ".data";
    OLLAMA_MODELS = ".ollama/models";
  };
  packages = with pkgs; [
    ollama
  ];
  enterShell = ''
    echo "$(tput bold)Hello from $(tput setaf 93)$name!$(tput sgr0)"
  '';
  enterTest = ''
    echo "Running tests"
    git --version | grep --color=auto "${pkgs.git.version}"
  '';
}
