<?php
// PayTech nous renvoie ici après un paiement réussi
$commande = $_GET['commande'] ?? '';
?>
<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><title>Merci !</title></head>
<body style="font-family: sans-serif; text-align:center; padding:50px;">
  <h1 style="color:green;">✅ Paiement reçu !</h1>
  <p>Merci ! Ta commande est confirmée.</p>
  <p>On prépare ton plat.</p>
  <br>
  <a href="../index.HTML" style="background:#000; color:#fff; padding:12px 20px; border-radius:8px; text-decoration:none;">Retour à l'accueil</a>
</body>
</html>s