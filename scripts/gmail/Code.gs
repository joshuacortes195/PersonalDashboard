// gmail sorter for joshuacortes195@gmail.com
// every 15 minutes it sends new job emails to resumefit and golfnow deals to the dashboard,
// and remembers each message it sent so nothing goes twice. setup steps are in SETUP.md

// how far back the first run looks
var FIRST_RUN_DAYS = 3
// mail that's never about a job, so it's skipped without sending anywhere
var SKIP_FROM = /(noreply@github\.com|no-reply@accounts\.google\.com|@canvaslms\.com|@instructure\.com)/i

// reads a script property, set them under Project Settings > Script properties
function prop_(name) {
  var value = PropertiesService.getScriptProperties().getProperty(name)
  if (!value) throw new Error('Missing script property ' + name)
  return value
}

// run this once by hand, it adds the 15 minute timer
function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t) })
  ScriptApp.newTrigger('sortInbox').timeBased().everyMinutes(15).create()
}

// true for golfnow and teeoff deal emails
function isGolf_(from, subject) {
  return /golfnow|teeoff/i.test(from) || /hot deal/i.test(subject)
}

// sends one email somewhere as json with a bearer secret, true when it was accepted
function post_(url, secret, payload) {
  var res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + secret },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  })
  var code = res.getResponseCode()
  if (code >= 300) console.warn('sending failed ' + code + ' ' + url)
  return code < 300
}

// message ids already sent, kept in script properties so a reply in an old thread still gets sent
function sentIds_() {
  try {
    return JSON.parse(PropertiesService.getScriptProperties().getProperty('SENT_IDS') || '[]')
  } catch (e) {
    return []
  }
}
// keeps the newest 400 ids, which fits under the property size limit
function saveSentIds_(ids) {
  PropertiesService.getScriptProperties().setProperty('SENT_IDS', JSON.stringify(ids.slice(-400)))
}

// the main job: every inbox message from the last few days that hasn't been sent yet
function sortInbox() {
  var sent = sentIds_()
  var seen = {}
  sent.forEach(function (id) { seen[id] = true })
  var threads = GmailApp.search('in:inbox newer_than:' + FIRST_RUN_DAYS + 'd', 0, 100)

  threads.forEach(function (thread) {
    thread.getMessages().forEach(function (msg) {
      var id = msg.getId()
      if (seen[id]) return
      var from = msg.getFrom()
      // never about a job, so it's marked done without sending
      if (SKIP_FROM.test(from)) {
        sent.push(id)
        seen[id] = true
        return
      }
      var payload = {
        messageId: id,
        from: from,
        subject: msg.getSubject(),
        body: msg.getPlainBody().slice(0, 20000),
        receivedAt: msg.getDate().toISOString(),
      }
      var ok = isGolf_(from, payload.subject)
        ? post_(prop_('DASHBOARD_INGEST_URL'), prop_('EMAIL_INGEST_SECRET'), payload)
        : post_(prop_('RESUMEFIT_INGEST_URL'), prop_('RESUMEFIT_EMAIL_TOKEN'), payload)
      // a message that failed is tried again on the next run
      if (ok) {
        sent.push(id)
        seen[id] = true
      }
    })
  })
  saveSentIds_(sent)
}
